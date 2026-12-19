const NohitService = require("../service/NohitService.js");
const DiscordService = require("../service/DiscordService");
const ModerationService = require("../service/ModerationService");

const Description = "Swaps your top role color for a different one of your choosing.";

async function run(message, args, client, user){
    DiscordService.setClient(client);

    const difficulty = args[0];
    if (!difficulty){
        return message.reply("Usage: `!changerole <difficulty (optional)> <boss (optional)>`\nExample: `!changerole death` or `!cr infernum br` or `!cr br`");
    }
    const boss = args[1];
    let difficultyStandard = "";
    if(boss){
        difficultyStandard = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
        let bossStandard = await NohitService.findBoss(message.guildId, boss);
        if(!difficultyStandard || !bossStandard){
            return message.reply("I can't seem to find that role. Perchance you may have typed it wrong?");
        }
        difficultyStandard = difficultyStandard + " " + bossStandard;
    }
    else{
        difficultyStandard = await NohitService.findDifficulty(message.guildId, difficulty, false)?.name;
        if(!difficultyStandard){
            difficultyStandard = await NohitService.findBoss(message.guildId, difficulty);
        }
        if(!difficultyStandard){
            return message.reply("I can't seem to find that role. Maybe you typed it wrong?");
        }
    }

    const unlocked = await ModerationService.checkUserRole(message.guildId, message.author.id, difficultyStandard);
    if(!unlocked){
        return message.reply("Nice try, but you don't have that role. Better get to nohitting, buddy.");
    }
    const roles = await ModerationService.getAssignableRoles(message.guildId);
    const displayed = await DiscordService.displayRole(message.guildId, user, difficultyStandard, roles);
    if (!displayed){
        return message.reply("That difficulty doesn't have a role associated with it yet.");
    }
    return message.reply("Role granted! Now you can go flex your accomplishments, or whatever.");
}

module.exports = {
    run,
    Description
};