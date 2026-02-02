/// <reference path="../pb_data/types.d.ts" />
migrate((db) => {
  const collection = new Collection({
    "id": "1dfoytdqp8rfjtm",
    "created": "2026-02-02 03:36:13.802Z",
    "updated": "2026-02-02 03:36:13.802Z",
    "name": "pageviews",
    "type": "base",
    "system": false,
    "schema": [
      {
        "system": false,
        "id": "tumtwvlr",
        "name": "site",
        "type": "relation",
        "required": true,
        "presentable": false,
        "unique": false,
        "options": {
          "collectionId": "7q2f3yudsub7zem",
          "cascadeDelete": true,
          "minSelect": null,
          "maxSelect": 1,
          "displayFields": null
        }
      },
      {
        "system": false,
        "id": "ih1maquh",
        "name": "path",
        "type": "text",
        "required": false,
        "presentable": false,
        "unique": false,
        "options": {
          "min": null,
          "max": null,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "1t8adkoe",
        "name": "referrer",
        "type": "text",
        "required": false,
        "presentable": false,
        "unique": false,
        "options": {
          "min": null,
          "max": null,
          "pattern": ""
        }
      },
      {
        "system": false,
        "id": "7vjuwg99",
        "name": "visitor_id",
        "type": "text",
        "required": false,
        "presentable": false,
        "unique": false,
        "options": {
          "min": null,
          "max": null,
          "pattern": ""
        }
      }
    ],
    "indexes": [],
    "listRule": "@request.auth.id != \"\" && site.user.id = @request.auth.id",
    "viewRule": "@request.auth.id != \"\" && site.user.id = @request.auth.id",
    "createRule": "",
    "updateRule": null,
    "deleteRule": "@request.auth.id != \"\" && site.user.id = @request.auth.id",
    "options": {}
  });

  return Dao(db).saveCollection(collection);
}, (db) => {
  const dao = new Dao(db);
  const collection = dao.findCollectionByNameOrId("1dfoytdqp8rfjtm");

  return dao.deleteCollection(collection);
})
