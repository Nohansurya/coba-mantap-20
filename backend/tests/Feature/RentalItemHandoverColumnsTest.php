<?php

namespace Tests\Feature;

use App\Models\RentalItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class RentalItemHandoverColumnsTest extends TestCase
{
    use RefreshDatabase;

    private function makeItem(): RentalItem
    {
        $user = User::factory()->create();
        $categoryId = DB::table('categories')->insertGetId([
            'name' => 'MPV', 'slug' => 'mpv', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $vehicleId = DB::table('vehicles')->insertGetId([
            'category_id' => $categoryId, 'name' => 'Toyota Avanza', 'license_plate' => 'DK 1234 AB',
            'daily_rate' => 350000, 'status' => 'available', 'image_url' => 'https://example.test/a.jpg',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $rentalId = DB::table('rentals')->insertGetId([
            'booking_code' => 'INV-TEST-001', 'user_id' => $user->id, 'grand_total' => 700000,
            'status' => 'approved', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $itemId = DB::table('rental_items')->insertGetId([
            'rental_id' => $rentalId, 'vehicle_id' => $vehicleId,
            'start_date' => now()->addDay()->toDateString(), 'end_date' => now()->addDays(3)->toDateString(),
            'total_days' => 2, 'subtotal' => 700000, 'status' => 'pending',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return RentalItem::findOrFail($itemId);
    }

    public function test_kolom_handover_kosong_untuk_unit_yang_belum_diserahterimakan(): void
    {
        $item = $this->makeItem();

        $this->assertNull($item->handed_over_at);
        $this->assertNull($item->handed_over_by);
        $this->assertNull($item->handover_checklist);
    }

    public function test_checklist_tersimpan_lewat_model_dan_dibaca_sebagai_array(): void
    {
        $item = $this->makeItem();
        $admin = User::factory()->create(['role' => 'admin']);

        $item->update([
            'status' => 'active',
            'handed_over_at' => now(),
            'handed_over_by' => $admin->id,
            'handover_checklist' => [
                'fuel_level' => 'half',
                'body_condition' => 'lecet',
                'accessories_complete' => true,
                'documents_complete' => false,
                'notes' => 'Lecet bemper depan',
            ],
        ]);

        $fresh = $item->fresh();

        $this->assertSame('half', $fresh->handover_checklist['fuel_level']);
        $this->assertTrue($fresh->handover_checklist['accessories_complete']);
        $this->assertFalse($fresh->handover_checklist['documents_complete']);
        $this->assertSame('Lecet bemper depan', $fresh->handover_checklist['notes']);
        $this->assertInstanceOf(\Carbon\CarbonInterface::class, $fresh->handed_over_at);
        $this->assertSame($admin->id, $fresh->handedOverBy->id);
    }

    public function test_hapus_user_pencatat_tidak_menghapus_unit(): void
    {
        $item = $this->makeItem();
        $admin = User::factory()->create(['role' => 'admin']);
        $item->update(['handed_over_by' => $admin->id]);

        // Soft delete menjaga jejak pencatat handover tanpa menghapus unit
        $admin->delete();
        $freshAfterSoftDelete = $item->fresh();
        $this->assertNotNull($freshAfterSoftDelete);
        $this->assertSame($admin->id, $freshAfterSoftDelete->handed_over_by);
        $this->assertSame($admin->id, $freshAfterSoftDelete->handedOverBy?->id);

        // Hard delete (forceDelete) memicu ON DELETE SET NULL tanpa menghapus unit
        $admin->forceDelete();
        $freshAfterForceDelete = $item->fresh();
        $this->assertNotNull($freshAfterForceDelete);
        $this->assertNull($freshAfterForceDelete->handed_over_by);
    }
}