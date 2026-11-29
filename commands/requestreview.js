const DiscordService = require("../service/DiscordService.js");
const NohitService = require("../service/NohitService.js");
const ModerationService = require("../service/ModerationService");

const { buildNohitEmbed } = require("../discord/embed_builder.js");
const { getNohitAndReply } = require("../discord/argument_util");

const Description = "Forwards a request for review of a specific nohit to the judges. Don't be shy! They don't bite, I promise!";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!requestreview <id>` or `!requestreview <boss> <difficulty>`.\nExample: `!requestreview 12504`, `!rr s-d scal`");
    }

    const { nohit, parsed } = await getNohitAndReply(message, user, args, true, true, false, true, "rrfi", "rrfn");
    if (!parsed){
        return;
    }


    if (nohit.UserComment === "Deleted" && nohit.UserID === 0){
        return message.reply("Really? Why would- yeah, that's not happening.");
    }
    if (await NohitService.lookupReview(message.guildId, nohit.ID)){
        return message.reply("Please be patient. The judges will get to it. If it's really been a while, ask them about it.");
    }

    let j = undefined;
    for (const judge of NohitService.userData.judges.get(message.guildId).values()){
        if (judge.JudgeID === parsed.ID){
            j = judge.JudgeID;
            break;
        }
        if (args.length > 0 && (judge.DefaultAlias.toLowerCase() === args[0].toLowerCase() || judge.Aliases.map(element => element.toLowerCase()).includes(args[0].toLowerCase()))){
            args.shift();
            j = judge.JudgeID;
            break;
        }
    }

    const diff = NohitService.resolveDifficulty(message.guildId, nohit.Difficulty);
    if (NohitService.resolveBoss(message.guildId, diff.base, nohit.Boss).special){
        return message.reply("You can't request reviews for submissions under this boss. If it's pending, it's already in the queue, anyways.");
    }

    const config = await ModerationService.getConfig(message.guildId);
    const channelId = config.getReview(diff.base.bias).ID;
    if (!channelId){
        return message.reply("Unfortunately, I can't submit your request, as that difficulty is not being judged.");
    }

    const msg = `**[!]** <@${message.author.id}> has requested a ${(nohit.Verification != "Pending") ? "re-" : ""}review for their ${nohit.Boss} nohit on ${diff.standard}! ${(j)
        ? `<@${j}>, you were specifically requested to judge this nohit.`
        : "Whenever a judge is available, a review would be appreciated."
    } ${(args.length === 0)
        ? "They, uh, didn't leave any reasoning."
        : `Their reasoning reads: "${args.join(" ")}"`}`;

    const replyPayload = await buildNohitEmbed(nohit, message.guildId);
    const rr = await DiscordService.sendMessageInChannel(msg, channelId, [replyPayload]);
    NohitService.addReview(message.guildId, nohit.ID, rr.id, diff.base.bias);
    
    return message.reply(`Your request has been submitted to ${(j) ? await DiscordService.getDisplayName(j, message.guildId) : "the judges"}!`);

}

module.exports = {
    run,
    Description
}