const { PermissionsBitField } = require('discord.js');
const { buildHelpEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Displays a list of commands, what they're used for, and how to use them.";

async function run(message, args, client, user){
    const replyPayload = await buildHelpEmbed(
        NohitService.checkJudge(message.guildId, message.author.id),
        message.member.permissions.has(PermissionsBitField.Flags.Administrator) || message.member.id === '549451313553997825' || message.member.id === '1233943368426328094',
        args[0]);
    return message.reply({embeds: [replyPayload]});
}

module.exports = {
    run,
    Description
}