const NohitService = require("../../service/NohitService.js");

const Description = "Adds custom boss aliases. Please be mature.";

async function run(message, args, client, user){
    if (args.length < 2){
        return message.reply("Usage: `!addalias <boss identifier (no spaces)> <list of aliases>`\nExample: `!addalias KingSlime ks slimeking`");
    }
    const parsed = await parseArgs(message.guildId, args);
    if (!parsed){
        return message.reply("No boss by that name could be found!");
    }

    if (parsed.duplicate.length === 0){
        if (args.length > 1) { args[args.length - 1] = `**and** ${args.at(-1)}` }
        return message.reply(`Aliases **${args.join((args.length > 2) ? ", " : " ")}** successfully added!`);
    }
    else{
        if (parsed.duplicate.length > 1) { parsed.duplicate[parsed.duplicate.length - 1] = `**and** ${parsed.duplicate.at(-1)}` }
        return message.reply(`Error: aliases **${parsed.duplicate.join((parsed.duplicate.length > 2) ? ", " : " ")}** already exist!`);
    }
}

async function parseArgs(guild, args){
    const bossName = args.shift().trim().toLowerCase();
        
    if (!(await NohitService.nohitData.getDifficulties(guild)).values()
        .some(d => d.bosses.some(b => b.name === bossName) || d.specialBosses.some(s => s.name === bossName))){
        return undefined
    }
    const aliases = args.map((alias) => alias.trim().toLowerCase());
    return { duplicate: await NohitService.addAliases(guild, bossName, aliases) };
}

module.exports = {
    run,
    Description
}
