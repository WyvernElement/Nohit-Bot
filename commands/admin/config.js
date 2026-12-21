const moderation = require("../../service/ModerationService.js");
const DiscordService = require("../../service/DiscordService.js");
const NohitService = require("../../service/NohitService.js");

const Description = "Set the channels for each function of the bot.";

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
    const submissionChannel = await parseChannel(args[0], client);
    const submissionLogChannel = await parseChannel(args[1], client);
    const journeyLogChannel = await parseChannel(args[2], client);
    const botCommandChannel = await parseChannel(args[3], client);
    const nohitQueueChannel = await parseChannel(args[4], client);
    const databaseBackupChannel = await parseChannel(args[5], client);
    if (!submissionChannel || !submissionLogChannel || !journeyLogChannel || !botCommandChannel || !nohitQueueChannel || !databaseBackupChannel) {
        return undefined;
    }
    return { submissionChannel, submissionLogChannel, journeyLogChannel, botCommandChannel, nohitQueueChannel, databaseBackupChannel };
}

async function deleteQueueMessage(channelId, messageId) {
    try {
        await DiscordService.deleteMessageInChannel(channelId, messageId);
    } catch (err) {
        if (err?.code !== 10008) {
            throw err;
        }
    }
}

async function run(message, args, client, user) {
    if (args.length === 0){
        return message.reply(
            "Usage: `!config <submissionChannel> <submissionLogChannel> <journeyLogChannel> <botCommandsChannel> <nohitQueueChannel> <databaseBackupChannel>`\nExample: `!config #submissions #submission-log #journey-log #nohit-queue #database-backups`"
        );
    }
    const parsed = await parseConfigArgs(args, client);
    if (!parsed) {
        return message.reply("One or more of the channels you provided do not exist.");
    }

    const existing = await moderation.getConfig(message.guildId);
    if (existing?.journeyQueueMessage){
        await deleteQueueMessage(existing.botCommandsChannel, existing.currentJudgesMessage);
        await deleteQueueMessage(existing.nohitQueueChannel, existing.journeyQueueMessage);
        await deleteQueueMessage(existing.nohitQueueChannel, existing.rrQueueMessage);
    }

    try {
        const aliases = await DiscordService.sendMessageInChannel(await NohitService.getAliasesComment(message.guildId), parsed.botCommandChannel);
        await aliases.pin("Active judges and aliases message");
        const queue = await DiscordService.sendMessageInChannel(await NohitService.getQueueComment(message.guildId), parsed.nohitQueueChannel);
        await queue.pin("Global journey queue message");
        const rr = await DiscordService.sendMessageInChannel(await NohitService.getReviewsComment(message.guildId), parsed.nohitQueueChannel);
        await rr.pin("Global requested review queue message");

        await moderation.configure(
            message.guildId,
            parsed.submissionChannel,
            parsed.submissionLogChannel,
            parsed.journeyLogChannel,
            parsed.botCommandChannel,
            parsed.nohitQueueChannel,
            parsed.databaseBackupChannel,
            aliases.id,
            queue.id,
            rr.id
        );

        return message.reply("**Server config updated.\nQueue messages replaced.**");
    }
    catch(e){
        console.log(e);
        return message.reply("Error: informational messages failed to send in one or more channels!");
    }
}

module.exports = {
    run,
    Description
};
