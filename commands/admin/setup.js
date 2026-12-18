const SetupService = require("../../service/SetupService.js");

async function run(message, args, client, user) {
    if (args[0] == "import") {
        const rolesAdded = await SetupService.run(message.guildId);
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
    run
};
