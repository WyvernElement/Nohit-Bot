const NohitService = require("../../service/NohitService.js");

const Description = "Adds a user as a judge. I swear to god, do not abuse this.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!addjudge <user id> <name> <special emoji> <special quote>`\nIf using an emoji from another server, make sure to use the format <:name|:id>. If you do not use the | to separate the name from the :, it will fail to conserve the id when sending.\nExample: `!addjudge 874464051697172492 CIT :cat: stop writing changelogs`")
    }
    const parsed = await parseArgs(args, message.guild);
    if (!parsed){
        return message.reply("That format is unacceptable. Try again.");
    }
    if (parsed.badId){
        return message.reply("Invalid user ID!");
    }

    await NohitService.addJudge(message.guildId, parsed.id, parsed.alias, parsed.emoji, parsed.quote);

    return message.reply(`<@${parsed.id}> added as judge!`);
}

async function parseArgs(args, guild){
    const id = args.shift().replace(/<@|>/g, "");
    const alias = args.shift();
    const emoji = args.shift()?.replace("|", "");
    const quote = args.join(" ");
    if (!await guild.members.cache.has(id)){
        return { badId: true };
    }
    if (!alias || quote.length === 0){
        return undefined;
    }
    return { id, alias, emoji, quote };
}

module.exports = {
    run,
    Description
}
