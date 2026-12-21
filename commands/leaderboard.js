const { buildBoardEmbed } = require("../discord/embed_builder.js");
const NohitService = require("../service/NohitService.js");

const Description = "Shows you your position relative to other nohitters in terms of total and verified nohits.";

async function run(message, args, client, user){
    const { Top } = await NohitService.nohitStats(message.guildId);
    
    let swap = false;
    const id = args[0]?.replace(/<@|>/g, "");
    if (id && Number.isFinite(Number(id))){
        if (NohitService.userData.checkUser(message.guildId, id)){
            swap = true;
        }
        else if (await client.users.fetch(id).catch(() => false)){
            return message.reply("That user hasn't submitted any nohits.");
        }
    }

    const page = swap ? undefined : Math.max(1, Number(args[0]));

    const replyPayload = await buildBoardEmbed(Top.Total, Top.Verified, page, swap ? id : message.author.id);
    return message.reply({embeds: [replyPayload]});
}

module.exports = {
    run,
    Description
}