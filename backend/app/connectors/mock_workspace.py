from .base import ConnectorFailure, DeliveryContext, Grant


class MockWorkspaceConnector:
    @staticmethod
    def check_fault(context: DeliveryContext) -> None:
        if context.fault_mode == "HTTP_503":
            raise ConnectorFailure("MOCK_UNAVAILABLE", 503, retryable=True)
        if context.fault_mode == "TIMEOUT":
            raise ConnectorFailure("TIMEOUT", retryable=True)

    async def provision(self, context: DeliveryContext):
        self.check_fault(context)
        for name in context.targets:
            yield Grant(name, str(context.employee_id), "ACTIVE")

    async def revoke(self, context: DeliveryContext) -> None:
        self.check_fault(context)
