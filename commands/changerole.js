const NohitService = require("../service/NohitService.js");
const DiscordService = require("../service/DiscordService");
const ModerationService = require("../service/ModerationService");

const Description = "Swaps your top role color for a different one of your choosing.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!changerole <difficulty (optional)> <boss (optional)>`\nExample: `!changerole death` or `!cr infernum br` or `!cr br`");
    }

    DiscordService.setClient(client);




    let search;
    let difficulty;
    if(args.length > 1){
        difficulty = NohitService.findDifficulty(message.guildId, args[0], false);
        if (!difficulty){
            difficulty = NohitService.findDifficulty(message.guildId, args[1], false);
            if (!difficulty){
                return message.reply(user.getResponse("lfd"));
            }
        }
        else{
            args.shift();
        }
        let bossStandard = NohitService.resolveBoss(message.guildId, difficulty, args[0])?.textName;
        if(!bossStandard){
            return message.reply(user.getResponse("crfb"));
        }
        search = difficulty.name + " " + bossStandard;
    }
    else{
        search = await NohitService.findDifficulty(message.guildId, args[0], false)?.name ?? await NohitService.findBoss(message.guildId, args[0]);
        if(!search){
            return message.reply(user.getResponse("crfd"));
        }
    }

    const unlocked = await ModerationService.checkUserRole(message.guildId, message.author.id, search);
    if(!unlocked){
        if (search.includes(' ')){
            search = search.slice(search.indexOf(' ') + 1);
            if (!(await ModerationService.checkUserRole(message.guildId, message.author.id, search))){
                return message.reply(user.getResponse("crfl"));
            }
        }
        else{
            return message.reply(user.getResponse("crfl"));
        }
    }
    const roles = await ModerationService.getAssignableRoles(message.guildId);
    const displayed = await DiscordService.displayRole(message.guildId, user, search, roles);
    if (!displayed){
        return message.reply("That difficulty doesn't have a role associated with it yet.");
    }
    return message.reply(user.getResponse("crfs"));
}

module.exports = {
    run,
    Description
};