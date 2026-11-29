const {getJourneyAndReply} = require("../discord/argument_util");

const Description = "Allows you to set a playlist for a given journey.";

async function run(message, args, client, user){
    const acceptedLinks = ["https://youtu.be/", "https://www.youtube.com/", "https://youtube.com"]; // unsure if bilibili has playlists, I don't use it
    const { journey, parsed } = await getJourneyAndReply(message, user, args, true, true);
    if (!parsed){
        return;
    }
    for (const link of acceptedLinks){
        if (args[0].startsWith(link)){
            journey.setPlaylist(args[0]);
            return message.reply("Playlist set!");
        }
    }
    return message.reply("What kind of link even is that? I've never seen it before.");
}

module.exports = {
    run,
    Description
}