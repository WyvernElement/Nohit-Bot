const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService");
const DiscordService = require("../service/DiscordService.js");

const Description = "Shows all journeys currently ready to be judged.";

async function run(message, args, client, user){
    const config = await ModerationService.getConfig(message.guildId);
    const bias = config.reviewChannels.keys().find(e => e.includes(args[0]?.toLowerCase()));

    let response = `**__Finished nohit journeys that currently need judging__**`

    let count = 0;
    const {journeys: objects, remaining: rem } = await NohitService.getViableCompletedJourneys(message.guildId, bias, true, true, 10);
    for (const obj of objects){
        count++;
        const journey = await NohitService.lookupJourney(message.guildId, obj.ID);
        const diff = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
        response += `\n${count}. **[${journey.ID}]** ${await DiscordService.getDisplayName(journey.UserID, message.guildId)} - ${journey.Difficulty} ${diff.emojis.join("")}`;
    }
    if (objects.length === 0){
        response += "\nNone!";
    }
    if (rem > 0){
        response += `... *+${rem}*`;
    }

    response += `\n\n**__Finished miscellaneous nohit journeys__**`

    count = 0;
    const { journeys: objects2, remaining: rem2 } = await NohitService.getViableCompletedJourneys(message.guildId, bias, true, false, 10);
    for (const obj of objects2){
        count++;
        if (obj.Nohit){
            const nohit = await NohitService.lookup(message.guildId, obj.ID);
            const resolved = NohitService.resolveDifficulty(message.guildId, nohit.Difficulty);
            const boss = NohitService.resolveBoss(message.guildId, resolved.base, nohit.Boss);
            if (boss){
                response += `\n${count}. **[${nohit.ID}]** ${await DiscordService.getDisplayName(nohit.UserID, message.guildId)} - ${boss.textName + ' ' + boss.emoji} on ${resolved.standard} ${resolved.emojis.join("")}`;
            }
        }
        else{
            const journey = await NohitService.lookupJourney(message.guildId, obj.ID);
            const diff = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
            response += `\n${count}. **[${journey.ID}]** ${await DiscordService.getDisplayName(journey.UserID, message.guildId)} - ${journey.Difficulty} ${diff.emojis.join("")}`;
        }
    }
    if (objects2.length === 0){
        response += "\nNone!";
    }
    if (rem > 0){
        response += `... *+${rem}*`;
    }

    return message.reply(response);
}

module.exports = {
    run,
    Description
}