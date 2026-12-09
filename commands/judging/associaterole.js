const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService");

const Description = "";

async function run(message, args, client){
    const difficulty = args[0];
    const role = args[1];
    const displayrole = args[2];

    const difficultyName = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;

    await ModerationService.addAssignableRole(message.guildId, difficultyName, role, displayrole);
    return message.reply("Role associated!");
}

module.exports = {
    run,
    Description
};