const NohitService = require("../../service/NohitService.js");
const {getJourneyAndReply} = require("../../discord/argument_util");

const Description = "Marks a journey as completed and awards the respective role(s).";

async function run(message, args, client, user) {
    if (args.length === 0){
        return message.reply("Usage: `!completejourney <id>` or `!completejourney <difficulty> <userid>`");
    }


    const { journey, parsed } = await getJourneyAndReply(message, user, args, true);
    if (!parsed){
        return;
    }
    
    journey.Completed = !journey.Finished;
    journey.Finished = !journey.Finished; // need a way to communicate with the roles and stuff

    return message.reply(`Journey ${journey.ID} marked as ${journey.Finished
        ? "completed! The role will now be awarded."
        : "not completed. The role will be rescinded."}`);
}

module.exports = {
    run,
    Description
};
