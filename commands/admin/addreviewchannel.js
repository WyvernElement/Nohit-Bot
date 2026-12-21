const moderation = require("../../service/ModerationService.js");
const DiscordService = require("../../service/DiscordService.js");
const NohitService = require("../../service/NohitService.js");

const Description = "Connects a review channel to a mod bias (Calamity/Fargos).";

async function parseChannel(value, client) {
    if (!value) {
        return undefined;
    }
    const mention = String(value).match(/^<#(\d+)>$/);
    if (mention) {
        return mention[1];
    }
    if (/^\d+$/.test(value)) {
        if (await client.channels.cache.has(value)){
            return value;
        }
    }
    return undefined;
}

async function parseConfigArgs(args, client) {
    const bias = args[0].toLowerCase();
    const reviewChannel = await parseChannel(args[1], client);
    if (!bias) {
        return undefined;
    }
    return { bias, reviewChannel };
}

async function run(message, args, client, user) {
    if (args.length === 0){
        return message.reply(
            "Usage: `!addreviewchannel <bias> <reviewchannel> to add or `!addreviewchannel <bias>` to remove.\nExample: `!arc fargos #fargo-nohit-review`"
        );
    }
    const parsed = await parseConfigArgs(args, client);
    if (args.length > 1 && !parsed.reviewChannel) {
        return message.reply("The review channel you provided does not exist.");
    }

    const existing = await moderation.getReviewExact(message.guildId, parsed.bias);
    if (existing){
        await DiscordService.deleteMessageInChannel(existing.ID, existing.Queue);
        await DiscordService.deleteMessageInChannel(existing.ID, existing.RR);
        if (args.length === 1){
            await moderation.removeReviewChannel(message.guildId, parsed.bias);
            return message.reply("Review channel removed! Make sure that none of your difficulties still use that bias.");
        }
    }
    else if (args.length === 1){
        return message.reply("That bias does not exist to be removed.");
    }

    try {
        const qMsg = await DiscordService.sendMessageInChannel(await NohitService.getQueueComment(message.guildId, parsed.bias), parsed.reviewChannel);
        await qMsg.pin();
        const rrMsg = await DiscordService.sendMessageInChannel(await NohitService.getReviewsComment(message.guildId, parsed.bias), parsed.reviewChannel);
        await rrMsg.pin();

        await moderation.addReviewChannel(
            message.guildId,
            parsed.bias,
            parsed.reviewChannel,
            qMsg.id,
            rrMsg.id
        );

        return message.reply("**Bias associated with channel.**");
    }
    catch(e){
        console.log(e);
        return message.reply("Error: informational messages failed to send!");
    }
}

module.exports = {
    run,
    Description
};
