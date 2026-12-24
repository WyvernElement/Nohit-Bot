const NohitService = require("../service/NohitService.js");
const {buildCatalogueEmbed} = require("../discord/embed_builder");
const {parseForKeywords} = require("../discord/argument_util");

const Description = "Fetches a list of the most recent verified nohits for a specific boss on a specific difficulty.";

async function run(message, args, client, user){
    if (args.length === 0){
        if (Math.random() < 0.25){
            return message.reply(":cat:");
        }
        return message.reply(
            "Usage: `!catalogue <difficulty (optional)> <boss (optional)> <count (optional)>` — one word per field, no spaces. Provide at least one argument.\nExample: `!catalogue death KingSlime 10`"
        );
    }

    const parsed = parseForKeywords(message.guildId, args);

    parsed.num = (parsed.num > 25) ? 25 : (parsed.num < 3) ? 3 : parsed.num ?? 5;
    const catalogueData = await NohitService.catalogue(message.guildId, parsed.Diff, parsed.Boss?.name, parsed.num, true);

    if(!catalogueData || catalogueData.length === 0){
        return message.reply(user.getResponse((!parsed.Boss || parsed.Boss.textName) ? "catfnull" : "nfb"));
    }
    
    const replyPayload = await buildCatalogueEmbed(message.guildId, catalogueData, true, false, parsed.Diff, parsed.Boss);

    return message.reply({
        embeds: [replyPayload]
    });
}
module.exports = {
    run,
    Description
};