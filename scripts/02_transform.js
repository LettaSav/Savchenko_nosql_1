// scripts/02_transform.js
// Запуск: mongosh "ВАШ_URI" --file scripts/02_transform.js

db = db.getSiblingDB("spotify");

// Create new collection for transformed data

function createCollection() {
  const collections = db.getCollectionNames();
  
  if (collections.includes("tracks")) {
    db.tracks.drop(); 
    print("Collection 'tracks' dropped.");
  } else {
    print("Collection 'tracks' does not exist yet.");
  }
  
  db.createCollection("tracks");
  print("✅ Collection 'tracks' created.");
}

createCollection();

print("Collections in 'spotify':", db.getCollectionNames());

db.tracks_raw.aggregate([
{
  $project: {
    _id: 0,
    track_id: 1,
    track_name: 1,
    album_name: 1,
    explicit: 1,
    popularity: 1,
    duration_ms: 1,
    track_genre: 1,
    duration_sec: {$round:[{$divide:["$duration_ms", 1000]},1]},
    popularity_tier: {
  $cond: {
    if: { $gte: ["$popularity", 70] },
    then: "high",
    else: {
      $cond: {
        if: { $gte: ["$popularity", 40] },
        then: "medium",
        else: "low"
      }
    }
  }
},
    artists: {
      $map: {
        input: { $split: [{ $ifNull: ["$artists", ""] }, "; "] },
        as: "artist",
        in: { $trim: { input: "$$artist" } }
      }
    },
    audio_features: {
      danceability: "$danceability",
      energy: "$energy",
      loudness: "$loudness",
      speechiness: "$speechiness",
      acousticness: "$acousticness",
      instrumentalness: "$instrumentalness",
      liveness: "$liveness",
      valence: "$valence",
      tempo: "$tempo",
      key: "$key",
      mode: "$mode",
      time_signature: "$time_signature"
    }
  }
},
{
    $project: {
      danceability: 0,
      energy: 0,
      loudness: 0,
      speechiness: 0,
      acousticness: 0,
      instrumentalness: 0,
      liveness: 0,
      valence: 0,
      tempo: 0,
      key: 0,
      mode: 0,
      time_signature: 0
    }
  },
{$out: "tracks"}
])
const count = db.tracks.countDocuments();
print(`Amount of the docs in the 'tracks': ${count}`);

print("Example of the transformed document:");
printjson(db.tracks.findOne());

