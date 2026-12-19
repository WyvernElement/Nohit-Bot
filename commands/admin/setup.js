const SetupService = require("../../service/SetupService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Do not use this";

async function run(message, args, client, user) {
    if (args[0] == "import") {
        if (await ModerationService.isSetupImported(message.guildId)) {
            return message.reply("Setup import can only be run once.");
        }

        const missing = await SetupService.missingImportRoles(message.guildId);
        if (missing.length > 0) {
            return message.reply(`Setup import needs these roles associated first:\n${missing.map(name => `- ${name}`).join("\n")}`);
        }

        const rolesAdded = await SetupService.run(message.guildId);
        await ModerationService.markSetupImported(message.guildId);
        return message.reply(`Nohit names updated;
Disqualified nohits archived;
Journey rework built;
User journeys connected;
Recorded ${rolesAdded} roles for completed difficulties;
Completed journeys reformatted;
Extraneous backup files deleted;
initialized successfully.`);
    }
}

module.exports = {
    run,
    Description
};
