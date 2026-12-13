const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "";

async function run(message, args, client){
    const difficulty = args[2];
    const role = args[0];
    const displayrole = args[1];

    const difficultyName = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
    if(!difficultyName){
        return message.reply("Couldn't find that difficulty.");
    }

    await ModerationService.addAssignableRole(message.guildId, difficultyName, role, displayrole);
    return message.reply("Role associated!");
}

module.exports = {
    run,
    Description
};