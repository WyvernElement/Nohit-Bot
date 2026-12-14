const { buildBoardEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Shows you your position relative to other nohitters in terms of total and verified nohits.";

async function run(message, args, client, user){
    
    const { Top } = await NohitService.nohitStats(message.guildId);
    const page = Number(args[0]);

    const replyPayload = await buildBoardEmbed(Top.Total, Top.Verified, page, message.author.id);
    return message.reply({embeds: [replyPayload]});
}

module.exports = {
    run,
    Description
}