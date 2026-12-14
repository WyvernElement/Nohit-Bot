const { buildNohitEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const { parseForKeywords } = require("../discord/argument_util.js");

const Description = "Looks up the most recent disqualified nohit by ID or by boss and difficulty.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("To use this, you'll need to supply either an ID or a boss and difficulty.");
    }

    const parsed = parseForKeywords(message.guildId, args);
    let nohit;
    if (parsed.num){
        nohit = await NohitService.lookupDQ(message.guildId, parsed.num);
        if (!nohit){
            return message.reply(user.getResponse("lfn", "DQ"));
        }
    }
    else{
        if (!parsed.Diff){
            return message.reply(user.getResponse("lfd"));
        }
        if (!parsed.Boss){
            return message.reply(user.getResponse("nfb"));
        }
        nohit = await NohitService.lookupDQByBoss(message.guildId, parsed.Diff, parsed.Boss.name);
        if (!nohit){
            return message.reply(user.getResponse("dqfnull"));
        }
    }
    if (!parsed){
        return;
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