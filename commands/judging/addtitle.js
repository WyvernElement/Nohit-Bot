const ModerationService = require("../../service/ModerationService.js");
const NohitService = require("../../service/NohitService.js");

const Description = "Adds a or modifies an existing profile title, color, and award condition.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply(`Usage: \`!addtitle <title name> <color hex code> <condition>\`
This command can be used to edit existing titles.
FOR TYING A TITLE TO A CONDITION:
Use \`boss=<alias>\` for defeating a given boss (verified)
Use \`nohit=#\` for certain number of submitted nohits
Use \`verified=#\` for a certain number of verified nohits
Use \`journey=#\` for completing a certain number of journeys
Use \`role=id\` for granting alongside a given role
Example: \`!addtitle Aspirant 0xD3D3D3 n=1\``);
    }

    const parsed = await parseArgs(message.guildId, args, message.guild.roles);

    if (!parsed){
        return message.reply("Something went wrong; did you submit a bad role ID?");
    }
    if (!parsed.condition.value){
        return message.reply("Condition formatted improperly!");
    }
    if (Number.isNaN(parsed.color)){
        return message.reply("Fucked up your color formatting");
    }
    if (!parsed.title){
        return message.reply("You missing a name?");
    }
    if (parsed.title.length < 4){
        return message.reply("Pick a longer name, that one is too short.");
    }


    const config = await ModerationService.getConfig(message.guildId);
    config.addTitle(parsed.title, parsed.color, parsed.condition);
    await ModerationService.configData.setConfig(message.guildId, config);
    if (parsed.condition.type === 'Role'){
        await message.reply('This may take a long time, sit tight!');
    }
    const added = await NohitService.addUserTitles(message.guildId, parsed.condition.type === 'Boss' ? parsed.condition.value : undefined);
    return message.reply(`Profile title ${parsed.title} added, automatically awarded to ${added} users!`)
}

async function parseArgs(guild, args, roles){
    const last = args.pop().split("=");
    let type = last[0].toLowerCase()
    for (const v of ['Nohit', 'Verified', 'Journey', 'Boss', 'Role' ]){
        if (v.toLowerCase().includes(type)){
            type = v;
            break;
        }
    }
    const condition = {
        type: type,
        value: type === 'Boss' ? await NohitService.findBoss(guild, last[1]) : last[1]
    };
    condition.fancy = formatDescription(condition, roles);
    if (!condition.fancy){
        return undefined;
    }
    
    const color = Number(args.pop());
    const title = args.join(" ");
    return { condition, color, title };
}

function formatDescription(condition, roles){
    switch(condition.type){
        case 'Nohit':
            return `Submit ${condition.value} nohit${condition.value === '1' ? "" : "s"}`;
        case 'Verified':
            return `Have ${condition.value} nohit${condition.value === '1' ? "" : "s"} verified`;
        case 'Journey':
            return `Finish ${condition.value} journey${condition.value === '1' ? "" : "s"}`;
        case 'Boss':
            return `Nohit ${condition.value}`;
        case 'Role':
            const name = roles.cache.get(condition.value)?.name;
            if (name === undefined){
                return undefined;
            }
            return `Earn the ${name} role`;
    }
}

module.exports = {
    run,
    Description
}
