const ModerationService = require("../../service/ModerationService.js");

const Description = "Locks/unlocks all command usage for non-judges and non-admins.";

async function run(message, args, client, user){
    
    const locked = await ModerationService.lockCommands(message.guildId, args[0]);

    return message.reply(`Command usage ${locked ? "" : "un"}locked for non-judges and non-admins.`);
}

module.exports = {
    run,
    Description
};
