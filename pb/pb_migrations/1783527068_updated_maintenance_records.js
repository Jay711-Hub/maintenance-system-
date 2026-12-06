/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_2782804830")

  // add field
  collection.fields.addAt(7, new Field({
    "help": "",
    "hidden": false,
    "id": "file1204091606",
    "maxSelect": 0,
    "maxSize": 0,
    "mimeTypes": null,
    "name": "attachments",
    "presentable": true,
    "protected": false,
    "required": false,
    "system": false,
    "thumbs": null,
    "type": "file"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_2782804830")

  // remove field
  collection.fields.removeById("file1204091606")

  return app.save(collection)
})
