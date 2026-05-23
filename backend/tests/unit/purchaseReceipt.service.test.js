const svc = require('../../services/purchaseReceiptService');
const PurchaseReceiptModel = require('../../models/purchase_receipt.model');
const PurchaseOrderModel = require('../../models/purchase_order.model');

jest.mock('../../models/purchase_receipt.model');
jest.mock('../../models/purchase_order.model');

const mockReceipt = { id: 'rec-1', purchase_order_id: 'po-1' };

beforeEach(() => jest.clearAllMocks());

describe('purchaseReceipt.service - createReceipt', () => {
  test('lança 400 quando purchaseOrderId ausente', async () => {
    await expect(svc.createReceipt('user-1', {}))
      .rejects.toMatchObject({ status: 400, message: 'purchaseOrderId obrigatório' });
  });

  test('lança 404 quando PO não existe', async () => {
    PurchaseOrderModel.findById.mockResolvedValue(null);
    await expect(svc.createReceipt('user-1', { purchaseOrderId: 'nao-existe' }))
      .rejects.toMatchObject({ status: 404 });
  });

  test('rejeita PO com status não confirmado/parcial', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ id: 'po-1', status: 'draft' });
    await expect(svc.createReceipt('user-1', { purchaseOrderId: 'po-1' }))
      .rejects.toMatchObject({ status: 400 });
  });

  test('cria recebimento e transiciona PO confirmada para received', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ id: 'po-1', status: 'confirmed', total_amount: 500 });
    PurchaseReceiptModel.create.mockResolvedValue(mockReceipt);
    PurchaseOrderModel.transition.mockResolvedValue({ id: 'po-1', status: 'received' });
    PurchaseReceiptModel.findById.mockResolvedValue(mockReceipt);

    const result = await svc.createReceipt('user-1', { purchaseOrderId: 'po-1' });

    expect(result).toEqual(mockReceipt);
    expect(PurchaseOrderModel.transition).toHaveBeenCalledWith('po-1', 'received');
    expect(PurchaseReceiptModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ totalReceivedAmount: 500, receivedBy: 'user-1' })
    );
  });

  test('aceita PO com status partial', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ id: 'po-1', status: 'partial', total_amount: 100 });
    PurchaseReceiptModel.create.mockResolvedValue(mockReceipt);
    PurchaseOrderModel.transition.mockResolvedValue({});
    PurchaseReceiptModel.findById.mockResolvedValue(mockReceipt);

    await expect(svc.createReceipt('user-1', { purchaseOrderId: 'po-1' })).resolves.toEqual(mockReceipt);
  });

  test('usa totalReceivedAmount informado quando presente', async () => {
    PurchaseOrderModel.findById.mockResolvedValue({ id: 'po-1', status: 'confirmed', total_amount: 500 });
    PurchaseReceiptModel.create.mockResolvedValue(mockReceipt);
    PurchaseOrderModel.transition.mockResolvedValue({});
    PurchaseReceiptModel.findById.mockResolvedValue(mockReceipt);

    await svc.createReceipt('user-1', { purchaseOrderId: 'po-1', totalReceivedAmount: 250 });
    expect(PurchaseReceiptModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ totalReceivedAmount: 250 })
    );
  });
});

describe('purchaseReceipt.service - consultas', () => {
  test('getReceipts retorna lista', async () => {
    PurchaseReceiptModel.findAll.mockResolvedValue([mockReceipt]);
    await expect(svc.getReceipts()).resolves.toEqual([mockReceipt]);
  });

  test('getReceiptsByPO retorna recebimentos da PO', async () => {
    PurchaseReceiptModel.findByOrder.mockResolvedValue([mockReceipt]);
    await expect(svc.getReceiptsByPO('po-1')).resolves.toEqual([mockReceipt]);
    expect(PurchaseReceiptModel.findByOrder).toHaveBeenCalledWith('po-1');
  });
});
