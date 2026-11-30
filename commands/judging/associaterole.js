const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService");

const Description = "";

async function run(message, args, client){
    const difficulty = args[0];
    const role = args[1];

    const roleSet = await NohitService.setRole(message.guildId, role, difficulty);
    if(!roleSet){
        return message.reply("Failed! Check the difficulty and try again");
    }
    await ModerationService.addAssignableRole(message.guildId, role);
    return message.reply("Role associated!");
}

module.exports = {
    run,
    Description
};