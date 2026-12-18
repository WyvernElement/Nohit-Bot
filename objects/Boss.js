class Boss{
    name; //no spaces
    textName; //has spaces
    progressionOrder;
    special;
    emoji;

    constructor(nameID, progressionOrder, canonicalName, special, emoji){
        this.name = nameID;
        this.textName = canonicalName;
        this.progressionOrder = progressionOrder;
        this.special = special ?? false;
        this.emoji = emoji;
    }

    reOrder(newOrder){
        this.progressionOrder = newOrder;
    }
}

module.exports = {Boss}