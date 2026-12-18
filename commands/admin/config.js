const moderation = require("../../service/ModerationService.js");
const DiscordService = require("../../service/DiscordService.js");
const NohitService = require("../../service/NohitService.js");

const Description = "Set the channels for each function of the bot.";

function parseChannel(value) {
    if (!value) {
        return undefined;
    }
    const mention = String(value).match(/^<#(\d+)>$/);
    if (mention) {
        return mention[1];
    }
    if (/^\d+$/.test(value)) {
        return value;
    }
    return undefined;
}

function parseConfigArgs(args) {
    const submissionChannel = parseChannel(args[0]);
    const submissionLogChannel = parseChannel(args[1]);
    const journeyLogChannel = parseChannel(args[2]);
    const botCommandChannel = parseChannel(args[3])
    const nohitQueueChannel = parseChannel(args[4]);
    const databaseBackupChannel = parseChannel(args[5]);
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
    const parsed = parseConfigArgs(args);
    if (!parsed) {
        return message.reply(
            "Usage: `!config <submissionChannel> <submissionLogChannel> <journeyLogChannel> <botCommandsChannel> <nohitQueueChannel> <databaseBackupChannel>`\nExample: `!config #submissions #submission-log #journey-log #nohit-queue #database-backups`"
        );
    }

    const existing = await moderation.getConfig(message.guildId);
    if (existing?.journeyQueueMessage){
        await deleteQueueMessage(existing.botCommandsChannel, existing.currentJudgesMessage);
        await deleteQueueMessage(existing.nohitQueueChannel, existing.journeyQueueMessage);
        await deleteQueueMessage(existing.nohitQueueChannel, existing.rrQueueMessage);
    }

    const aliases = await DiscordService.sendMessageInChannel(await NohitService.getAliasesComment(message.guildId), parsed.botCommandChannel);
    aliases.pin("Active judges and aliases message");
    const queue = await DiscordService.sendMessageInChannel(await NohitService.getQueueComment(message.guildId), parsed.nohitQueueChannel);
    queue.pin("Global journey queue message");
    const rr = await DiscordService.sendMessageInChannel(await NohitService.getReviewsComment(message.guildId), parsed.nohitQueueChannel);
    rr.pin("Global requested review queue message");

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

    return message.reply("Server config updated.\nQueue messages replaced.");
}

module.exports = {
    run,
    Description
};
