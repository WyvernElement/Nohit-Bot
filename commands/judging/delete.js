const DiscordService = require("../../service/DiscordService");
const NohitService = require("../../service/NohitService.js");
const ModerationService = require("../../service/ModerationService");

const { getNohitAndReply } = require("../../discord/argument_util");

const Description = "Deletes a nohit. Do **__NOT__** use this without proper discretion. It is restricted to judges-only specifically for this reason.";

async function run(message, args, client, user) {
    if (args.length === 0){
        return message.reply("Usage: `!delete <id>` or `!delete <boss> <difficulty> <userid>`");
    }

    const savedArgs = [...args];

    const { nohit, parsed } = await getNohitAndReply(message, user, args, true, true, true, false);
    if (!parsed){
        return;
    }
    if (!nohit && !parsed.ID){
        return message.reply("Please provide a user ID. Yes, even if it's *your* nohit you want to delete. This is judge-locked for a reason.");
    }

    if(nohit.UserComment === "Deleted" && nohit.UserID === 0){
        return message.reply("Stop, stop! It's already dead!");
    }
    
    try {
        if (parsed.num){ // parseForKeywords might remove the wrong things
            savedArgs.splice(savedArgs.indexOf(parsed.num), 1);
            args = savedArgs;
        }

        const member = await DiscordService.getMember(nohit.UserID);
        await member.send(`Your nohit **[${nohit.ID}]** - **${nohit.Boss}** on **${nohit.Difficulty}** mode was deleted by __${message.author.displayName}__.
${(args.length === 0)
            ? ""
            : `Reason: "${args.join(" ")}"`
        }`);
    }
    catch (e) {
        console.error(e);
    }
    const config = await ModerationService.getConfig(message.guildId);
    const channelId = config.getReview(NohitService.resolveDifficulty(message.guildId, nohit.Difficulty).base.bias)?.ID;
    const messageId = (await NohitService.lookupReview(message.guildId, nohit.ID))?.ID; // need to find a better place for this, but it's fine, it's only here and in !rrr
    if (channelId && messageId){
        try {
            await DiscordService.deleteMessageInChannel(channelId, messageId);
        }
        catch(e){
            console.error(e);
        }
    }

    await NohitService.deleteNohit(message.guildId, nohit);

    return message.reply(`Nohit **[${nohit.ID}]** deleted, I hope that was necessary.`);
}

module.exports = {
    run,
    Description
};
