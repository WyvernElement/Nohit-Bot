const { buildNohitEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const { getNohitAndReply } = require("../discord/argument_util");

const Description = "Looks up a nohit by ID or boss, difficulty, and user.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("You'll need to give me an ID or specify the boss and difficulty (and user, if it's not yours!)");
    }

    const { nohit, parsed } = await getNohitAndReply(message, user, args, true, true);
    if (!parsed){
        return;
    }

    if(nohit.UserComment === "Deleted" && nohit.UserID === 0){
        if(parsed.num === '12504' && Math.random() < 0.1){
            return message.reply("<:12504:1004184204881436733>");
        }
        return message.reply("This nohit has been deleted.");
    }

    else{
        const replyPayload = await buildNohitEmbed(nohit, message.guild.id);
        return message.reply({embeds: [replyPayload]});
    }
}

module.exports = {
    run,
    Description
}