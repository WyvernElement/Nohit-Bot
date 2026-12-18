const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Connects a set of roles to a provided *special* boss.";

async function run(message, args, client){
    const role = args[0];
    const displayrole = args[1];
    const boss = args[2];
    const difficulty = args [3];

    if (!role || !displayrole || !boss){
        return message.reply("Usage: `!associatespecialrole <list role id> <display role id> <boss> <optional difficulty>` - one word each, no spaces.\nExample: `!asr 12345 54321 br i`");
    }

    let bossName = await NohitService.findBoss(message.guildId, boss);
    if(!bossName){
        return message.reply("Couldn't find that boss");
    }
    if(difficulty){
        const difficultyName = NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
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