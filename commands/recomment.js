const NohitService = require("../service/NohitService.js");
const { getNohitAndReply } = require("../discord/argument_util");

const Description = "Allows you to add, change, or remove your comment on a nohit.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("C'mon. Gimme a nohit, then let me know what you want to change the comment to. `!recomment 12504 this will change the comment` and all that.");
    }

    const savedArgs = [...args];

    const { nohit, parsed } = await getNohitAndReply(message, user, args, true, true, false, true, undefined, "rcfn", "rcfsn");
    if (!parsed){
        return;
    }

    if (parsed.num){ // parseForKeywords might remove the wrong things
        savedArgs.splice(savedArgs.indexOf(parsed.num), 1);
        args = savedArgs;
    }

    const comment = args.join(" ");
    await NohitService.recomment(message.guildId, nohit.ID, comment);
    return message.reply((comment.length === 0) ? "Comment removed!" : "Comment rewritten!");
}

module.exports = {
    run,
    Description
}
