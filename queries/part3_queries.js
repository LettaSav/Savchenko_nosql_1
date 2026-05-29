db = db.getSiblingDB("spotify");

//Завдання 1. Топ-10 виконавців за середньою популярністю

const topArtists = db.tracks.aggregate([
     { $unwind: "$artists" },

    {
        $group: {
            _id: "$artists",
            tracks_count: { $sum: 1 },
            avg_popularity: { $avg: "$popularity" }
        }
    },
    { 
        $match: 
        { tracks_count: { $gte: 5 } }
    },
    { 
        $sort:
        { avg_popularity: -1 } },
    { $limit: 10 },
    {
    $project: {
      _id: 0,
      artist: "$_id",
      avg_popularity: { $round: ["$avg_popularity", 1] }
    }
  }
]).toArray();

print("🔥 Top 10 Artists");
printjson(topArtists);

//Завдання 2. Розподіл треків за настроєм

db = db.getSiblingDB("spotify");

const moodStats = db.tracks.aggregate([
  // 1. Фільтр: тільки треки з валідними значеннями

  {
    $addFields: {
        mood:{
      $cond: [
    { $and: [
        { $gte: ["$audio_features.valence", 0.5] },
        { $gte: ["$audio_features.energy", 0.5] }
    ]},
    "happy",
    { $cond: [
      { $and: [
          { $lt: ["$audio_features.valence", 0.5] },
          { $gte: ["$audio_features.energy", 0.5] }
      ]},
      "angry",
      { $cond: [
        { $and: [
            { $gte: ["$audio_features.valence", 0.5] },
            { $lt: ["$audio_features.energy", 0.5] }
        ]},
        "calm",
        "sad"  // default
      ]}
    ]}
  ]
    }
}
  },

  {
    $group: {
      _id: "$mood",
      count: { $sum: 1 }
    }
  },

  { $sort: { count: -1 } },

  {
    $project: {
      _id: 0,
      mood: "$_id",
      tracks_count: "$count"
    }
  }
]).toArray();

// 🖨️ Вивід у вигляді таблиці
print("\n🎵 Tracks by Mood");
console.table(moodStats);

//Завдання 3. Найбільш «танцювальний» жанр
const danceTracks = db.tracks.aggregate([
  { 
    $group:{
      _id: "$track_genre",
      tracks_count: { $sum: 1 },
      avg_danceability: { $avg: "$audio_features.danceability" },
      avg_energy: { $avg: "$audio_features.energy" },
      avg_valence: { $avg: "$audio_features.valence" }
    }
  },
  {$match:
    {
     tracks_count: { $gte: 100 }
    }
  },
  { $sort: { avg_danceability: -1 } },
  {
    $project: {
      _id:0,
      track_genre: "$_id",
      avg_danceability: { $round: ["$avg_danceability", 3] },
      avg_energy: { $round: ["$avg_energy", 3] },
      avg_valence: { $round: ["$avg_valence", 3] },
      tracks_count: 1
  }
}
]).toArray();

print("\n💃 Most Danceable Genres");
const result = danceTracks.map((doc, i) => ({
  rank: i < 2 ? (i === 0 ? "🥇 #1" : "🥈 #2") : "",
  ...doc
}));

console.table(result);