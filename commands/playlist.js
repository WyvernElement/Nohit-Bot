const {getJourneyAndReply} = require("../discord/argument_util");
const NohitService = require("../service/NohitService");

const Description = "Allows you to set a playlist for a given journey.";

async function run(message, args, client, user){
    if (args.length === 0){
        return message.reply("Usage: `!playlist <id OR difficulty> <playlist link>`\nAccepts playlists from YouTube and Bilibili.\nExample: `!playlist 1021 https://youtube.com/playlist?list=RDijJ15c8dzdo&playnext=1`");
    }
    const acceptedLinks = ["https://youtu.be/", "https://www.youtube.com/", "https://youtube.com"]; // unsure if bilibili has playlists, I don't use it
    const { journey, parsed } = await getJourneyAndReply(message, user, args, true, true);
    if (!parsed){
        return;
    }
    for (const link of acceptedLinks){
        if (args[0].startsWith(link)){
            await NohitService.setPlaylist(message.guildId, journey, args[0]);
            return message.reply("Playlist set!");
        }
    }
    return message.reply("What kind of link even is that? I've never seen it before.");
}

module.exports = {
    run,
    Description
}