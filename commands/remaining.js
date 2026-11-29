const DiscordService = require("../service/DiscordService");
const NohitService = require("../service/NohitService.js");
const {getJourneyAndReply} = require("../discord/argument_util");

const Description = "Shows what nohits a journey given by ID or difficulty and user is missing.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply( "Usage: `!remaining <id>` or `!progress <difficulty> <user>`.\nExample: `!remaining 101`, `!rem d 1233943368426328094`")
    }

    const { journey, parsed } = await getJourneyAndReply(message, user, args, true);
    if (!parsed){
        return;
    }


    if (!parsed.DiffObj){
        const resolved = NohitService.resolveDifficulty(message.guildId, journey.Difficulty);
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
        const index = bossNames.indexOf(nohit.Boss);
        if(index > -1){
            bossNames.splice(index, 1);
        }
    }
    let response = `__Remaining nohits for **${await DiscordService.getDisplayName(journey.UserID)}** on **${journey.Difficulty}** mode__\n\n`;
    for(const boss of bossNames){
        response += boss + "\n";
    }
    response += `\n**${bossNames.length}** nohits remaining. Best of luck :salute:`

    const messages = [];
    while (response.length > 2000){
        const index = response.lastIndexOf("\n", 2000)
        messages.push(response.slice(0, index));
        response = response.slice(index);
    }
    messages.push(response);

    message.reply(messages.shift())
    for (const response of messages){
        message.channel.send(response);
    }
}
module.exports = {
    run,
    Description
};