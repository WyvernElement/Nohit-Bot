const SetupService = require("../../service/SetupService.js");

async function run(message, args, client, user){
    const rolesAdded = await SetupService.run(message.guildId);
    return message.reply(`Nohit names updated;\nJourney rework built;\nJourneys updated;\nCompleted journeys reformatted;\nRecorded ${rolesAdded} roles for completed difficulties;\ninitialized successfully.`);
}

module.exports = {
    run
};
