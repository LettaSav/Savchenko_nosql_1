db = db.getSiblingDB("spotify");
//Drop the indexes except for _id
const indexes = db.tracks.getIndexes();
indexes.forEach(idx => {
  if (idx.name !== '_id_') {
    db.tracks.dropIndex(idx.name);
    print(`   Dropped: ${idx.name}`);
  }
});

//Завдання 1. Аналіз запиту та індексація


const explainNoIndex = db.tracks.find({
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 }
}).sort({ popularity: -1 }).explain("executionStats");

//Creating Index
db.tracks.createIndex({ track_genre: 1, "audio_features.danceability": 1, popularity: -1 });

//Re-running the same query with index
const explainWithIndex = db.tracks.find({
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 }
}).sort({ popularity: -1 }).explain("executionStats");


print("\n📈 FINAL COMPARISON:");
console.table([{
  test: "No Index",
  stage: explainNoIndex.queryPlanner.winningPlan.stage,
  input: explainNoIndex.queryPlanner.winningPlan.inputStage?.stage || "N/A",
  docs: explainNoIndex.executionStats.totalDocsExamined,
  time_ms: explainNoIndex.executionStats.executionTimeMillis + "ms",
  total_keys: explainNoIndex.executionStats.totalKeysExamined
},  {
  test: "With Index",
  stage: explainWithIndex.queryPlanner.winningPlan.stage,
  input: explainWithIndex.queryPlanner.winningPlan.inputStage?.stage || "N/A",
  docs: explainWithIndex.executionStats.totalDocsExamined,
  time_ms: explainWithIndex.executionStats.executionTimeMillis + "ms",
  total_keys: explainWithIndex.executionStats.totalKeysExamined
}]);

//Завдання 2. Індекс для інших полів

db.tracks.createIndex({
   "explicit": 1,
   "audio_features.speechiness": 1,
   "audio_features.instrumentalness": 1

});

const workMusicIndex = db.tracks.find({
   "explicit": false,
   "audio_features.speechiness": { $gte: 0.1 },
   "audio_features.instrumentalness": { $gte: 0.5 }

}).explain("executionStats");

print("\n🎯 Index Creation for Work Music:")
console.table([{
  test: "Index for Work Music",
  stage: workMusicIndex.queryPlanner.winningPlan.stage,
  input: workMusicIndex.queryPlanner.winningPlan.inputStage?.stage || "N/A",
  docs: workMusicIndex.executionStats.totalDocsExamined,
  time_ms: workMusicIndex.executionStats.executionTimeMillis + "ms",
  total_keys: workMusicIndex.executionStats.totalKeysExamined
}]); 


