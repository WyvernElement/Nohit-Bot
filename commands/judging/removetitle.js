const ModerationService = require("../../service/ModerationService.js");
const NohitService = require("../../service/NohitService.js");

const Description = "Removes an existing profile title.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!removetitle <title name>`\nExample: `!removetitle Aspirant`");
    }

    const search = args.join(" ");
    if (search.length < 4){
        return message.reply("Alias is too short. Don't want to be removing the wrong item now, do we?")
    }
    const config = await ModerationService.getConfig(message.guildId);
    const remove = config.findTitle(search);
    if (!remove){
        return message.reply("That title doesn't exist. Did you spell the name right?")
    }
    config.removeTitle(remove);
    await ModerationService.configData.setConfig(message.guildId, config);
    const removed = await NohitService.removeUserTitle(message.guildId, remove);
    return message.reply(`Profile title ${remove} deleted, automatically removed from ${removed} users!`)
}

module.exports = {
    run,
    Description
}
