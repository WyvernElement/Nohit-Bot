const NohitService = require("../../service/NohitService.js");

const Description = "Sets a judge's list of aliases. You can use this one for yourself if you want.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!addjudgealiases <user id> <alias list>`\nExample: `!addjudgealiases 874464051697172492 CongratsIsTrash SiT Congrats`")
    }
    const id = args.shift().replace(/<@|>/g, "");
    if (!await message.guild.members.cache.has(id)){
        return message.reply("That's not a valid user ID.");
    }
    if (!NohitService.checkJudge(message.guildId, id)){
        return message.reply("That user isn't a judge, what're you trying to do?");
    }

    await NohitService.setJudgeAliases(message.guildId, id, args);

    return message.reply(`Judge aliases ${(args.length === 0) ? "removed" : "added"}!`);
}

module.exports = {
    run,
    Description
}
