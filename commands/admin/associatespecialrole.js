const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "";

async function run(message, args, client){
    const role = args[0];
    const displayrole = args[1];
    const boss = args[2];
    const difficulty = args [3];

    let bossName = await NohitService.findBoss(message.guildId, boss);
    if(!bossName){
        return message.reply("Couldn't find that boss");
    }
    if(difficulty){
        const difficultyName = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
        if(!difficultyName){
            return message.reply("Couldn't find that difficulty.");
        }
        bossName = difficultyName + " " + bossName;
    }

    await ModerationService.addAssignableRole(message.guildId, bossName, role, displayrole);
    return message.reply("Role associated!");
}

module.exports = {
    run,
    Description
};