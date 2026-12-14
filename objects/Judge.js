class Judge{
    JudgeID;
    DefaultAlias;
    Aliases;
    Quote;
    Emoji;
    Next;
    Prev = [];

    constructor(id, alias, emoji, quote){
        this.JudgeID = id;
        this.DefaultAlias = alias;
        this.Aliases = [];
        this.Emoji = emoji;
        this.Quote = quote;
    }
}
module.exports = {Judge}