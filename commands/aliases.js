const {MessageFlags} = require('discord.js');
const { buildAliasesEmbeds, pageButtons } = require("../discord/embed_builder.js");
const { parseForKeywords } = require("../discord/argument_util");
const NohitService = require("../service/NohitService.js");

const Description = "Fetches a list of all currently accepted boss aliases for a specified difficulty.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Hey! Unfortunately, due to the number of potential aliases, we've decided to split them up by difficulty. Don't worry; aliases will of course work across difficulties!");
    }

    const parsed = parseForKeywords(message.guildId, args);
    if (!parsed.DiffObj){
        return message.reply("Couldn't quite get that, try again please.");
    }
    console.log(parsed);

    const embeds = await buildAliasesEmbeds(parsed.Diff, parsed.DiffObj, NohitService.getAllAliases(message.guildId));
    if(embeds.length === 0){
        return message.reply("No bosses found on that difficulty!");
    }
    let page = 0;

    const reply = await message.reply({
        embeds : [embeds[page]],
        components: await pageButtons(page, embeds.length, 'alias')
    });

    const collector = reply.createMessageComponentCollector({time : 180 * 1000});

    collector.on("collect", async (interaction) => {
        try {
            if(interaction.user.id !== message.author.id){
                return await interaction.reply({
                    content: "You did not run this command so you cannot change pages.",
                    flags: MessageFlags.Ephemeral
                });
            }

            let nextPage = page;
            if(interaction.customId === "alias:next") nextPage++;
            if(interaction.customId === "alias:back") nextPage--;

            await interaction.update({
                embeds : [embeds[nextPage]],
                components: await pageButtons(nextPage, embeds.length, 'alias')
            });
            page = nextPage;
        } catch (e) {
            console.log(e);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: "Something went wrong, please try again later.",
                        flags: MessageFlags.Ephemeral
                    });
                } else {
                    await interaction.reply({
                        content: "Something went wrong, please try again later.",
                        flags: MessageFlags.Ephemeral
                    });
                }
            } catch (replyError) {
                console.log(replyError);
            }
        }
    })
    
    collector.on("end", async() => {
        await reply.edit({
            components: []
        }).catch(() => {});
    })
}

module.exports = {
    run,
    Description
}