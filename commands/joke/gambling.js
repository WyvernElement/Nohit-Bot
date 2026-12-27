function getRandomPetPull(){
    const random = Math.random();
    let rare;
    let picture;
    if (oneIn(5, random)){ // 20%
        rare = 2;
        picture = acquirePull(Rare);
    }
    else if (oneIn(10, random)){ // 8%
        rare = 3;
        picture = acquirePull(SuperRare);
    }
    else if (oneIn(40, random)){ // 1.8%
        rare = 4;
        picture = acquirePull(UltraRare);
    }
    else if (oneIn(100, random)){ // 0.702%
        rare = 5;
        picture = acquirePull(SuperDuperUltraLegendaryGodlikeUltimateDivineProvidenceRare);
    }
    else{ // 0.69498%
        rare = 1;
        picture = acquirePull(Rare);
    }

    let stars;
    let rarity;
    switch (rare){
        case 1:
            stars = ':star:'
            rarity = 'Normal';
            break;
        case 2:
            stars = ':star: :star:'
            rarity = 'Rare';
            break;
        case 3:
            stars = ':star: :star: :star:'
            rarity = 'Super Rare';
            break;
        case 4:
            stars = ':star: :star: :star: :star:'
            rarity = 'Ultra Rare';
            break;
        case 5:
            stars = ':star: :star: :star: :star: :star:'
            rarity = 'Super Duper Super Ultra Legendary Godlike Ultimate Divine Providence Rare';
            break;
    }
    
    return { stars, rarity, name: picture[0], url: picture[1] };
}

function acquirePull(array){
    return array[Math.floor(Math.random()*array.length)];
}

function oneIn(number, random){
    return Math.ceil(random*number) === 1;
}





const Normal = [
    ['','']
];

const Rare = [
    ['','']
];

const SuperRare = [
    ['Sleepy Ginger...','https://cdn.discordapp.com/attachments/1586393488793018468/1586394007930544222/PXL_20260805_040932678.jpg?ex=6b31240d&is=6b2fd28d&hm=4718a3dcb0304b07a8ef60838c8d4a2ec6a1f6f58131f9f82c64eed7f6c88344&'],
    ['BELLIGERENT GINGER','https://cdn.discordapp.com/attachments/1586393488793018468/1586394008559685773/PXL_20260720_161218763.MP.jpg?ex=6b31240d&is=6b2fd28d&hm=ba3fd217a4ff1ee0ab447701d28547078f3420bb4e9709d5186c83624b374f38&'],
    ['TIIINYYYYYYYY GINGER','https://cdn.discordapp.com/attachments/1586393488793018468/1586394009088032819/PXL_20260620_144238883.jpg?ex=6b31240d&is=6b2fd28d&hm=b38dee43778caa4d832a5d71eaa9231e7ff7974c16dad963df593077f7f2af5d&'],
    ['Dejected Ginger','https://cdn.discordapp.com/attachments/1586393488793018468/1586394009759125565/PXL_20260810_173116649.jpg?ex=6b31240d&is=6b2fd28d&hm=51fca453a8ed8b0beb320626ec995fef242b123e8c88460edabb019012678b7d&'],
    ['A dark, foreboding feeling overtakes you. You know this face, even in its absence.','https://cdn.discordapp.com/attachments/1586393488793018468/1586394010271092756/IMG_20261129_123250.jpg?ex=6b31240d&is=6b2fd28d&hm=e9dcfcb658dec2eaef6f33194d394ec3c28b49566b8d8be992d228c3a18f5941&'],
];

const UltraRare = [
    ['✨ Icon ✨','https://cdn.discordapp.com/attachments/1586393488793018468/1586394006135509144/PXL_20260605_040531495.jpg?ex=6b31240c&is=6b2fd28c&hm=4b1ae234da9badc765e39e3b59859573cb7eef9946dab5bbd057d59628a7147c&'],
    ['Armed and Dangerous','https://cdn.discordapp.com/attachments/1586393488793018468/1586394006659670047/PXL_20260822_024000704.jpg?ex=6b31240c&is=6b2fd28c&hm=c9aff9fdf4c9d4205fcd0c8415b3b48c0850404ff7e6f276f07f6a34eecc88b5&'],
    ['Scoopy Snacks 👀','https://cdn.discordapp.com/attachments/1586393488793018468/1586394007263510669/PXL_20261225_132429674.jpg?ex=6b31240d&is=6b2fd28d&hm=20ff309f1bc6a517b6dc39508de208e830fb3470c00fd38637c4c7a8298855f7&'],
];

const SuperDuperUltraLegendaryGodlikeUltimateDivineProvidenceRare = [
    ['Ginger and Cade sleepy after a long morning of causing trouble','https://cdn.discordapp.com/attachments/1586393488793018468/1586394005384470589/PXL_20261225_181924270.jpg?ex=6b31240c&is=6b2fd28c&hm=ca727f86e28499618f85a48bef397942ecd7386e0725be52ea86dd83f991dcb2&']
];



module.exports = getRandomPetPull;
