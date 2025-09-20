"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const db_1 = __importDefault(require("../db"));
const validate_1 = __importDefault(require("../middleware/validate"));
const productValidation_1 = require("../validations/productValidation");
const response_1 = require("../utils/response");
const router = (0, express_1.Router)();
// GET all products
router.get('/', (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const products = yield db_1.default.product.findMany();
    (0, response_1.sendSuccess)(res, products);
})));
// GET a single product by id
router.get('/:id', (0, validate_1.default)(productValidation_1.productIdSchema), (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const product = yield db_1.default.product.findUnique({
        where: { id: Number(id) },
    });
    if (product) {
        (0, response_1.sendSuccess)(res, product);
    }
    else {
        res.status(404).send('Product not found'); // Or use sendError
    }
})));
// POST a new product
router.post('/', (0, validate_1.default)(productValidation_1.createProductSchema), (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const newProduct = yield db_1.default.product.create({
        data: req.body,
    });
    (0, response_1.sendSuccess)(res, newProduct, 201);
})));
// PUT to update a product
router.put('/:id', (0, validate_1.default)(productValidation_1.updateProductSchema), (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    const updatedProduct = yield db_1.default.product.update({
        where: { id: Number(id) },
        data: req.body,
    });
    (0, response_1.sendSuccess)(res, updatedProduct);
})));
// DELETE a product
router.delete('/:id', (0, validate_1.default)(productValidation_1.productIdSchema), (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { id } = req.params;
    yield db_1.default.product.delete({
        where: { id: Number(id) },
    });
    (0, response_1.sendSuccess)(res, null, 204);
})));
exports.default = router;
