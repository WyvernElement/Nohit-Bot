const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService.js");

const Description = "Connects a set of roles to a provided *special* boss.";

async function parseRole(value, guild) {
    if (!value) {
        return undefined;
    }
    const mention = String(value).match(/^<#(\d+)>$/);
    if (mention) {
        return mention[1];
    }
    if (/^\d+$/.test(value)) {
        if (await guild.roles.cache.has(value)){
            return value;
        }
    }
    return undefined;
}

async function run(message, args, client){
    if (args.length < 3){
        return message.reply("Usage: `!associatespecialrole <list role id> <display role id> <boss> <optional difficulty>` - one word each, no spaces.\nExample: `!asr 12345 54321 br i`");
    }

    const role = await parseRole(args[0], message.guild);
    const displayrole = await parseRole(args[1], message.guild);
    const boss = args[2];
    const diff = args [3];

    if (!role || !displayrole){
        return message.reply("One or both of those role IDs are invalid.");
    }

    let key;
    if(diff){
        const difficulty = NohitService.findDifficulty(message.guildId, diff, false);
        if(!difficulty){
            return message.reply("Couldn't find that difficulty.");
        }
        const bossName = NohitService.resolveBoss(message.guildId, difficulty, boss)?.textName;
        if(!bossName){
            return message.reply("That boss doesn't exist on that difficulty.");
        }
        key = difficulty.name + " " + bossName;
    }
    else{
        key = await NohitService.findBoss(message.guildId, boss);
        if(!key){
            return message.reply("Couldn't find that boss");
        }
    }

    await ModerationService.addAssignableRole(message.guildId, key, role, displayrole);
    return message.reply("**Role associated!**");
}

module.exports = {
    run,
    Description
};