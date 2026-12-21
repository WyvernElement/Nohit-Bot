const SetupService = require("../../service/SetupService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Use a single time to reformat a Nohit Bot v2 folder into a Nohit Bot v3 folder. Can and should only be used once.";

async function run(message, args, client, user) {
    if (args[0] == "import") {
        if (await ModerationService.isSetupImported(message.guildId)) {
            return message.reply("Setup import can only be run once.");
        }

        const missing = await SetupService.missingImportRoles(message.guildId);
        if (missing.length > 0) {
            return message.reply(`Setup import needs these roles associated first:\n${missing.map(name => `- ${name}`).join("\n")}`);
        }

        const rolesAdded = await SetupService.run(message.guildId, message.guild);
        await ModerationService.markSetupImported(message.guildId);
        return message.reply(`**Nohit names updated;
Boss names updated;
Disqualified nohits archived;
Journey rework built;
User journeys connected;
Recorded ${rolesAdded} roles for completed difficulties;
Completed journeys reformatted;
Extraneous backup files deleted;
initialized successfully.**`);
    }
}

module.exports = {
    run,
    Description
};
