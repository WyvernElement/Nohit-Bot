const NohitService = require("../../service/NohitService.js");

const Description = "Removes a provided boss aliases.";

async function run(message, args, client, user){
    const parsed = await parseArgs(message.guildId, args);
    if (parsed.badargs){
        return message.reply("Usage: `!removealias <alias>`\nExample: `!removealias ks`");
    }
    if (parsed.missing.length === 0){
        if (args.length > 1) { args[args.length - 1] = `**and** ${args.at(-1)}` }
        return message.reply(`Aliases **${args.join((args.length > 2) ? ", " : " ")}** successfully removed!`);
    }
    else{
        if (parsed.missing.length > 1) { parsed.missing[parsed.missing.length - 1] = `**and** ${parsed.missing.at(-1)}` }
        return message.reply(`Error: aliases **${parsed.missing.join((parsed.missing.length > 2) ? ", " : " ")}** do not exist exist!`);
    }
}

async function parseArgs(guild, args){
    if (args.length === 0){
        return { badargs: true }
    }
    return { missing: await NohitService.removeAliases(guild, args) };
}

module.exports = {
    run,
    Description
}
