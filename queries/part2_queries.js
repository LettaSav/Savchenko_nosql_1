
db = db.getSiblingDB("spotify");

//Завдання 1. Треки для вечірки
const partyTracks = db.tracks.find({
    "audio_features.danceability": { $gt: 0.7 },
    "audio_features.energy": { $gt: 0.7 },
    "duration_sec": { $gte: 180, $lte: 300 }
}).toArray();

print("🎉 Party Tracks");
print("Amount found: " + partyTracks.length);
printjson(partyTracks); 

//Завдання 2. Виконавці, у яких усі треки популярні

const popularArtists = db.tracks.aggregate([
     { $unwind: "$artists" },
    {
        $match: {
            popularity: { $gte: 60 }
        }
    },
    {
        $group: {
            _id: "$artists",
            tracks_count: { $sum: 1 },
            min_popularity: { $min: "$popularity" }, 
            max_popularity: { $max: "$popularity" },
            avg_popularity: { $avg: "$popularity" }
        }
    },
    { 
        $match: 
        { tracks_count: { $gte: 3 } }
    },
    { 
        $sort:
        { avg_popularity: -1 } },
    { $limit: 20 },
    {
    $project: {
      _id: 0,
      artist: "$_id",
      tracks_count: 1,
      min_popularity: 1,
      avg_popularity: { $round: ["$avg_popularity", 1] }
    }
  }
]).toArray();

print("🔥 Top 20 Popular Artists");
printjson(popularArtists);


//Завдання 3. Нетипові треки

const uniqueTracks = db.tracks.aggregate([
  {
    $group: {
      _id: "$track_genre",
      avg_tempo: { $avg: "$audio_features.tempo" },
      stdDev_tempo: { $stdDevPop: "$audio_features.tempo" }
    }
  },

  {
    $lookup: {
      from: "tracks",
      let: { 
        genre: "$_id", 
        avg: "$avg_tempo", 
        std: "$stdDev_tempo" 
      },
      pipeline: [
        {
          $match: {
            $expr: {
              $and: [
                { $eq: ["$track_genre", "$$genre"] },
                { $ne: ["$$std", null] }, 
                { $gt: [
                    "$audio_features.tempo", 
                    { $add: ["$$avg", { $multiply: [2, "$$std"] }] }
                  ]
                }
              ]
            }
          }
        },
        {
          $project: {
            _id: 0,
            track_name: 1,
            track_id: 1,
            tempo: 1,
            artists: 1
          }
        }
      ],
      as: "outlier_tracks"
    }
  },

  {
    $project: {
      _id: 0,
      genre: "$_id",
      avg_tempo: { $round: ["$avg_tempo", 2] },
      outlier_threshold: {
        $round: [
          { $add: ["$avg_tempo", { $multiply: [2, "$stdDev_tempo"] }] },
          2
        ]
      },
      outlier_tracks: 1
    }
  },

  { $sort: { "outlier_tracks.length": -1 } }
]).toArray();

print("🎭 Unique Tracks by Genre");
printjson(uniqueTracks);

        //Завдання 4: Треки для фонової роботи

const backgroundTracks = db.tracks.find({
    "audio_features.loudness": { $lt: -10 },
    "audio_features.speechiness": { $lt: 0.1 },
    "audio_features.instrumentalness": { $gt: 0.5 },
    explicit: false
},
{
    _id: 0,
    track_name: 1,
    artists: 1,
    track_genre: 1,
    "audio_features.loudness": 1,
    "audio_features.speechiness": 1,
    "audio_features.instrumentalness": 1,
    "audio_features.tempo": 1
}).toArray();

print("💼 Background Work Tracks");
printjson(backgroundTracks);
