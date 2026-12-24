const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const {getJourneyAndReply} = require("../discord/argument_util");
const {salute} = require("../discord/emoji_util");

const Description = "Shows what nohits a journey given by ID or difficulty and user is missing.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply( "Usage: `!remaining <id>` or `!progress <difficulty> <user (optional)>`.\nExample: `!remaining 101`, `!rem d 1233943368426328094`")
    }

    const { journey, parsed } = await getJourneyAndReply(message, user, args, true);
    if (!parsed){
        return;
    }


    const resolved = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
    if (!parsed.DiffObj){
        parsed.DiffObj = resolved ? resolved.base : NohitService.findDifficulty(message.guildId, journey.Difficulty);
    }
    let bosses = parsed.DiffObj.bosses;
    bosses.sort((a, b) => a.progressionOrder - b.progressionOrder);
    let bossNames = [];
    for(const boss of bosses) {
        bossNames.push(boss.textName);
    }
    for(const nohitID of journey.NohitIDs){
        let nohit = await NohitService.lookup(message.guildId, nohitID);
        if (nohit.Verification === "Disqualified"){
            continue;
        }
        const index = bossNames.indexOf(nohit.Boss);
        if(index > -1){
            bossNames.splice(index, 1);
        }
    }
    let response = `__Remaining nohits for **${await DiscordService.getDisplayName(journey.UserID, message.guildId)}** on **${journey.Difficulty}** mode__ ${resolved.emojis.join("")}\n\n`;
    if (bossNames.length){
        for(const boss of bossNames){
            response += boss + "\n";
        }
        response += `\n**${bossNames.length}** nohits remaining. Best of luck ${salute}`
    }
    else{
        response += "No bosses left to submit! Great work, dear!";
    }

    const messages = [];
    while (response.length > 2000){
        const index = response.lastIndexOf("\n", 2000)
        messages.push(response.slice(0, index));
        response = response.slice(index);
    }
    messages.push(response);

    await message.reply(messages.shift())
    for (const response of messages){
        await message.channel.send(response);
    }
}
module.exports = {
    run,
    Description
};