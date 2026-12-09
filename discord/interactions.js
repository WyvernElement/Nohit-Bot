function messageInteractions(message, client, user){
    const hi = ["hi", "hey", "hello", "hallo", ":3"];
    const wrong = ["no", "nah", "don", "not", "fals", "fake", "nu", "wrong"];
    const rude = ["die", "idiot", "hate", "fuck", "stupid", "ass", "bad"];
    const response = user.getResponse("ping",
        user.getResponse("hi"),
        message.content === `<@${client.user.id}>`,
        hi.some(e => message.content.toLowerCase().includes(e)),
        wrong.some(e => message.content.toLowerCase().includes(e)),
        rude.some(e => message.content.toLowerCase().includes(e))
    );
    if (response){
        message.reply(response);
    }
}

module.exports = { messageInteractions }