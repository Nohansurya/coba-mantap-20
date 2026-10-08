<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CategoryController extends Controller
{
    /**
     * GET /api/categories  (publik)
     * Respons: { "data": [ {id, name, slug, description, vehicles_count} ] }
     */
    public function index(): AnonymousResourceCollection
    {
        return CategoryResource::collection(
            Category::withCount('vehicles')->orderBy('id')->get()
        );
    }
}
