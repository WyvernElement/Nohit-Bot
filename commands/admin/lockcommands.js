const ModerationService = require("../../service/ModerationService.js");

const Description = "Locks/unlocks all command usage for non-judges and non-admins.";

function parseBoolean(value) {
    const normalized = String(value).trim().toLowerCase();
    if (["true", "yes", "y", "1", "modifier", "mod"].includes(normalized)) {
        return true;
    }
    if (["false", "no", "n", "0", "base"].includes(normalized)) {
        return false;
    }
    return undefined;
}

async function run(message, args, client, user){
    
    const locked = await ModerationService.lockCommands(message.guildId, parseBoolean(args[0]));

    return message.reply(`**Command usage ${locked ? "" : "un"}locked for non-judges and non-admins.**`);
}

module.exports = {
    run,
    Description
};
