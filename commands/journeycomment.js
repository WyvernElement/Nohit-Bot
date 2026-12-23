const NohitService = require("../service/NohitService.js");
const {getJourneyAndReply} = require("../discord/argument_util");

const Description = "Allows you to add, change, or remove your comment for a journey.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!journeycomment <id OR difficulty> <comment (optional)>`\nExample: `!journeycomment 232 super happy with how I did this time :)` or `!jc d Let it be known that I HATE destroyer.`");
    }

    const savedArgs = [...args];

    const { journey, parsed } = await getJourneyAndReply(message, user, args, true, true);
    if (!parsed){
        return;
    }

    if (parsed.num){ // parseForKeywords might remove the wrong things
        savedArgs.splice(savedArgs.indexOf(parsed.num), 1);
        args = savedArgs;
    }

    const comment = args.join(" ");
    await NohitService.journeyComment(message.guildId, journey, comment);
    return message.reply((comment.length === 0) ? "Journey comment removed!" : "Journey comment rewritten!");
}

module.exports = {
    run,
    Description
}
