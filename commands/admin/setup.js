const NohitService = require("../../service/NohitService.js");

const Description = "Does a bunch of stuff. Should only be run once";

function completedJourneyBias(guildId, difficultyText){
    const resolved = NohitService.resolveDifficulty(guildId, difficultyText);
    if (resolved?.base){
        return resolved.base.bias;
    }
    if (typeof difficultyText !== "string"){
        return undefined;
    }
    const baseToken = difficultyText.split("-").map(part => part.trim()).filter(Boolean).at(-1);
    const found = baseToken ? NohitService.findDifficulty(guildId, baseToken, false) : undefined;
    if (!found || found.isModifier || found.bias == null){
        return undefined;
    }
    return found.bias;
}

async function run(message, args, client, user){
    for (const nohit of NohitService.nohitData.nohits.get(message.guildId).values()){
        const boss = NohitService.resolveBoss(message.guildId, NohitService.resolveDifficulty(message.guildId, nohit.Difficulty)?.base, nohit.Boss);
        nohit.Boss = boss?.textName ?? nohit.Boss;
    }
    await NohitService.nohitData.saveNohits(message.guildId);
    await NohitService.nohitData.buildJourneysFromNohitBotv2(message.guildId);
    await NohitService.addJourneyAssociation(message.guildId);
    const roles = await NohitService.assignCompletedRoleIDs(message.guildId);

    const ignore = NohitService.nohitData.importIgnoredJourneys(message.guildId);
    const list = await NohitService.completedJourneysList(message.guildId);
    if (list[0]?.UserID){
        for (let i = 0; i < list.length; i++){
            const journey = await NohitService.lookupByUser(message.guildId, list[i].UserID, list[i].Difficulty);
            if (!journey){
                list.splice(i--, 1);
            }
            else{
                const bias = completedJourneyBias(message.guildId, journey?.Difficulty);
                if (bias == null){
                    list.splice(i--, 1);
                    continue;
                }
                const ignored = ignore.some((e) => e.Key === journey.UserID && e.Value === journey.Difficulty);
                list[i] = { ID: journey?.ID, Bias: bias, Ignored: ignored, Nohit: false };
            }
        }
        NohitService.nohitData.saveCompleteJourneys(message.guildId);
    }
    return message.reply(`Nohit names updated;\nJourney rework built;\nJourneys updated;\nCompleted journeys reformatted;\nRecorded ${roles.rolesAdded} roles for completed difficulties;\ninitialized successfully.`);
}

module.exports = {
    run,
    Description
}
