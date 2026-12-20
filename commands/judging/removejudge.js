const NohitService = require("../../service/NohitService.js");

const Description = "Removes a user as a judge. I swear to god, do not abuse this either.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!removejudge <user id>`\nExample: `!removejudge 874464051697172492`")
    }
    const id = args[0].replace(/<@|>/g, "");
    if (!message.guild.members.cache.has(id)){
        return message.reply("That's not a valid user ID.");
    }
    if (!NohitService.checkJudge(message.guildId, id)){
        return message.reply("That user isn't a judge, what're you trying to do?");
    }

    const judge = await NohitService.removeJudge(message.guildId, id);

    return message.reply(`<@${judge.JudgeID}> removed as judge.`);
}


module.exports = {
    run,
    Description
}
