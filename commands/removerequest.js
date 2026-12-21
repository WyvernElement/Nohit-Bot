const DiscordService = require("../service/DiscordService.js");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService");

const { getNohitAndReply } = require("../discord/argument_util");

const Description = "Removes a given currently pending review request.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!removerequest <id>` or `!removerequest <boss> <difficulty>`.\nExample: `!removerequest 12504`, `!rrr s-d scal`");
    }
    
    const isJudge = NohitService.checkJudge(message.guildId, message.author.id);

    const { nohit, parsed } = await getNohitAndReply(message, user, args, true, true, false, !isJudge, isJudge ? undefined : "rrrfi", isJudge ? "rrrfnj" : "rrrfn");
    if (!parsed){
        return;
    }

    
    const diff = NohitService.resolveDifficulty(message.guildId, nohit.Difficulty).base;
    if (NohitService.resolveBoss(message.guildId, diff, nohit.Boss).special){
        return message.reply(user.getResponse("rrrfbs"));
    }

    const config = await ModerationService.getConfig(message.guildId);
    const channelId = config.getReview(diff.bias)?.ID;
    if (!channelId){
        return message.reply(user.getResponse("rrrfr"));
    }
    
    const messageId = (await NohitService.lookupReview(message.guildId, nohit.ID))?.ID;
    if (!messageId){
        if (!isJudge){
            return message.reply(user.getResponse("rrrfnull"));
        }
        else{
            return message.reply("Hm, seems like you put in the wrong identifiers... that nohit isn't up for review.");
        }
    }
    await DiscordService.deleteMessageInChannel(channelId, messageId);
    await NohitService.removeReview(message.guildId, nohit.ID);
    
    return message.reply(user.getResponse("rrrs"));

}

module.exports = {
    run,
    Description
}